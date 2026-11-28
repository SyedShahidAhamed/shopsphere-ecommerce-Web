
import { Router } from 'express';
import Product from '../models/Product.js';

const router = Router();

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const CACHE_TTL = 2 * 60 * 1000;
const responseCache = new Map();

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were',
  'i', 'me', 'my', 'you', 'your', 'we', 'our',
  'please', 'can', 'could', 'would', 'should',
  'suggest', 'recommend', 'show', 'find', 'give',
  'want', 'need', 'looking', 'for', 'some', 'any',
  'under', 'below', 'above', 'within', 'price',
  'best', 'good', 'product', 'products', 'buy',
  'with', 'and', 'or', 'in', 'on', 'at', 'to',
  'hi', 'hello', 'hey', 'thanks', 'thank',
  'cheapest', 'cheaper', 'cheap', 'least', 'cost',
  'lowest', 'low', 'affordable', 'budget',
  'expensive', 'most', 'costly',
  'available', 'availability', 'stock', 'instock',
  'store', 'shop', 'me'
]);

function extractBudget(message) {
  const match = message.match(
    /(?:under|below|within|less than|max(?:imum)?|budget(?:\s+of)?)\s*₹?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs)?/i
  );

  if (!match) return null;

  let amount = Number(match[1].replace(/,/g, ''));

  if (match[2]?.toLowerCase() === 'k') {
    amount *= 1000;
  }

  if (['lakh', 'lakhs'].includes(match[2]?.toLowerCase())) {
    amount *= 100000;
  }

  return Number.isFinite(amount) ? amount : null;
}

function getSearchTerms(message) {
  return message
    .toLowerCase()
    .replace(/₹|rs\.?|inr|[\d,]+/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word))
    .slice(0, 5);
}

function isCheapestRequest(message) {
  return /\b(cheapest|least cost|lowest price|lowest cost|most affordable|affordable|cheaper|cheap|budget friendly)\b/i.test(message);
}

function isGeneralQuestion(message) {
  const text = message.toLowerCase();

  return /^(hi|hello|hey|thanks|thank you|good morning|good evening|how are you)[!. ]*$/i.test(text) ||
    /^(what is your name|who are you|what can you do)[?!. ]*$/i.test(text);
}

function getCachedResponse(message) {
  const cached = responseCache.get(message);

  if (!cached) return null;

  if (Date.now() > cached.expiresAt) {
    responseCache.delete(message);
    return null;
  }

  return cached.reply;
}

function cacheResponse(message, reply) {
  if (responseCache.size > 100) {
    const firstKey = responseCache.keys().next().value;
    responseCache.delete(firstKey);
  }

  responseCache.set(message, {
    reply,
    expiresAt: Date.now() + CACHE_TTL
  });
}

router.post('/chat', async (req, res) => {
  try {
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return res.status(503).json({
        message: 'AI assistant is not configured. Check backend environment variables.'
      });
    }

    const message = String(req.body.message || '').trim();

    if (!message || message.length > 1500) {
      return res.status(400).json({
        message: 'Enter a message up to 1500 characters.'
      });
    }

    const normalizedMessage = message.toLowerCase().replace(/\s+/g, ' ');

    // Cache simple greetings only.
    if (isGeneralQuestion(normalizedMessage)) {
      const cached = getCachedResponse(normalizedMessage);

      if (cached) {
        return res.json({
          success: true,
          reply: cached
        });
      }
    }

    const terms = getSearchTerms(message);
    const budget = extractBudget(message);
    const cheapest = isCheapestRequest(message);

    const productQuery = {
      active: true
    };

    // Apply maximum budget.
    if (budget !== null) {
      productQuery.price = { $lte: budget };
    }

    // Affordable and cheapest requests only show in-stock products.
    if (cheapest) {
      productQuery.stock = { $gt: 0 };
    }

    // Search text fields only.
    // category is an ObjectId, so do not use regex on it.
    if (terms.length > 0) {
      const regexConditions = terms.map(term => {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');

        return {
          $or: [
            { name: regex },
            { brand: regex },
            { description: regex }
          ]
        };
      });

      productQuery.$or = regexConditions;
    }

    // Fetch products from MongoDB.
    let productQueryBuilder = Product.find(productQuery)
      .select('name brand price stock description')
      .limit(12)
      .lean();

    if (cheapest) {
      productQueryBuilder = Product.find(productQuery)
        .select('name brand price stock description')
        .sort({ price: 1 })
        .limit(12)
        .lean();
    }

    const products = await productQueryBuilder;

    const catalog = products.map(product => ({
      name: product.name,
      brand: product.brand,
      price: product.price,
      stock: product.stock,
      description: product.description
    }));

    const prompt = `
You are ShopSphere's friendly AI shopping assistant.

Instructions:
- Answer naturally, clearly and concisely.
- Recommend products based on customer requirements.
- Use only the supplied catalogue for product prices and stock.
- Never invent product details, prices or availability.
- If the customer asks for the cheapest or most affordable product,
  identify the lowest-priced in-stock product.
- Products are sorted by ascending price for cheapest requests.
- Mention actual product names and prices.
- If no relevant products are found, say so honestly.
- If the customer asks for products under a budget,
  recommend only products within that budget.
- Never claim an order is paid, verified, cancelled or shipped.
- Private order lookup is not connected to this public chatbot.
- Direct customers to My Orders for private order questions.
- Never request passwords, OTPs, card details or payment credentials.

Relevant product catalogue:
${JSON.stringify(catalog)}

Customer message:
${message}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 350
          }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', {
        status: response.status,
        message: data.error?.message,
        code: data.error?.status
      });

      if (response.status === 429) {
        return res.status(429).json({
          message: 'The assistant is receiving too many requests. Please try again shortly.'
        });
      }

      if (response.status === 503) {
        return res.status(503).json({
          message: 'The AI service is temporarily busy. Please try again shortly.'
        });
      }

      return res.status(502).json({
        message: 'The AI assistant is temporarily unavailable. Please try again.'
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('')
      .trim();

    if (!answer) {
      return res.status(502).json({
        message: 'The assistant could not prepare an answer. Please try again.'
      });
    }

    if (isGeneralQuestion(normalizedMessage)) {
      cacheResponse(normalizedMessage, answer);
    }

    return res.json({
      success: true,
      reply: answer
    });

  } catch (error) {
    if (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError'
    ) {
      return res.status(504).json({
        message: 'The assistant is taking longer than expected. Please try again.'
      });
    }

    console.error('ShopSphere chatbot error:', error);

    return res.status(500).json({
      message: 'Unable to reach the assistant right now.'
    });
  }
});

export default router;
