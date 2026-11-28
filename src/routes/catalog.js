import {Router} from 'express';import mongoose from 'mongoose';import Product from '../models/Product.js';import Category from '../models/Category.js';import Review from '../models/Review.js';import {protect,adminOnly} from '../middleware/auth.js';import {asyncHandler} from '../utils/asyncHandler.js';import {cacheGet,cacheSet,cacheDeleteByPrefix} from '../config/redis.js';
const router=Router();const productOut=p=>({...p.toObject(),id:p._id.toString(),categoryId:p.category?._id?.toString(),categoryName:p.category?.name||''});const categoryOut=c=>({...c.toObject(),id:c._id.toString()});
router.get('/categories',asyncHandler(async(req,res)=>{const cached=await cacheGet('shopsphere:categories');if(cached)return res.json(cached);const rows=(await Category.find({active:true}).sort({name:1})).map(categoryOut);await cacheSet('shopsphere:categories',rows,300);res.json(rows);}));
router.get('/categories/:id',asyncHandler(async(req,res)=>{const c=await Category.findById(req.params.id);if(!c)return res.status(404).json({message:'Category not found'});res.json(categoryOut(c));}));
router.post('/categories',protect,adminOnly,asyncHandler(async(req,res)=>{const c=await Category.create({name:req.body.name,description:req.body.description});await cacheDeleteByPrefix('shopsphere:categories');res.status(201).json(categoryOut(c));}));
router.put('/categories/:id',protect,adminOnly,asyncHandler(async(req,res)=>{const c=await Category.findByIdAndUpdate(req.params.id,{name:req.body.name,description:req.body.description},{new:true,runValidators:true});if(!c)return res.status(404).json({message:'Category not found'});await cacheDeleteByPrefix('shopsphere:categories');res.json(categoryOut(c));}));
router.delete('/categories/:id',protect,adminOnly,asyncHandler(async(req,res)=>{if(await Product.exists({category:req.params.id}))return res.status(409).json({message:'Move or delete products in this category first'});const c=await Category.findByIdAndDelete(req.params.id);if(!c)return res.status(404).json({message:'Category not found'});await cacheDeleteByPrefix('shopsphere:categories');await cacheDeleteByPrefix('shopsphere:products:');res.status(204).end();}));
router.get('/products',asyncHandler(async(req,res)=>{const cacheKey='shopsphere:products:'+JSON.stringify(req.query);const cached=await cacheGet(cacheKey);if(cached)return res.json(cached);let {page=0,size=10,sortBy='price',direction='asc',category,brand,minPrice,maxPrice,keyword}=req.query;page=Math.max(0,Number(page)||0);size=Math.min(100,Math.max(1,Number(size)||10));const allowed=['price','name','createdAt','updatedAt','stock'];if(!allowed.includes(sortBy))return res.status(400).json({message:`Invalid sort field: ${sortBy}`});const filter={active:true};if(category){const raw=String(category).trim();const aliases={'home':'Home & Kitchen','home & living':'Home & Kitchen','home and living':'Home & Kitchen'};const actual=aliases[raw.toLowerCase()]||raw;const escaped=actual.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const c=await Category.findOne({name:new RegExp(`^${escaped}$`,'i')});if(c)filter.category=c._id;else filter.category=null;}if(brand)filter.brand=new RegExp(String(brand).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');if(minPrice!==undefined||maxPrice!==undefined)filter.price={...(minPrice!==undefined?{$gte:Number(minPrice)}:{}),...(maxPrice!==undefined?{$lte:Number(maxPrice)}:{})};if(keyword)filter.$text={$search:String(keyword)};const [rows,total]=await Promise.all([Product.find(filter).populate('category','name').sort({[sortBy]:direction==='desc'?-1:1,_id:1}).skip(page*size).limit(size),Product.countDocuments(filter)]);const result={content:rows.map(productOut),page,size,totalElements:total,totalPages:Math.ceil(total/size),first:page===0,last:page+1>=Math.ceil(total/size)};await cacheSet(cacheKey,result,60);res.json(result);}));
router.get('/products/:id',asyncHandler(async(req,res)=>{const p=await Product.findById(req.params.id).populate('category','name');if(!p||!p.active)return res.status(404).json({message:'Product not found'});res.json(productOut(p));}));
router.post('/products',protect,adminOnly,asyncHandler(async(req,res)=>{
 const {name,description,price,stock,brand='',imageUrl,categoryId}=req.body;
 const cleanName=String(name||'').trim(),cleanBrand=String(brand||'').trim();
 if(!cleanName)return res.status(400).json({message:'Product name is required'});
 const category=await Category.findById(categoryId);if(!category)return res.status(400).json({message:'Valid categoryId is required'});
 const duplicate=await Product.findOne({active:true,category:category._id,$or:[{nameKey:cleanName.toLocaleLowerCase('en'),brandKey:cleanBrand.toLocaleLowerCase('en')},{name:new RegExp('^'+cleanName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i'),brand:new RegExp('^'+cleanBrand.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i')}]});
 if(duplicate)return res.status(409).json({message:'This product already exists for the selected brand and category. Edit the existing product instead.'});
 const p=await Product.create({name:cleanName,nameKey:cleanName.toLocaleLowerCase('en'),brand:cleanBrand,brandKey:cleanBrand.toLocaleLowerCase('en'),description,price,stock,imageUrl,category:category._id});
 await p.populate('category','name');await cacheDeleteByPrefix('shopsphere:products:');res.status(201).json(productOut(p));
}));
router.put('/products/:id',protect,adminOnly,asyncHandler(async(req,res)=>{
 const current=await Product.findById(req.params.id);if(!current)return res.status(404).json({message:'Product not found'});
 const data={...req.body};const categoryId=data.categoryId||data.category||current.category;const category=await Category.findById(categoryId);if(!category)return res.status(400).json({message:'Valid category is required'});
 const cleanName=String(data.name??current.name).trim(),cleanBrand=String(data.brand??current.brand??'').trim();
 const duplicate=await Product.findOne({_id:{$ne:current._id},active:true,nameKey:cleanName.toLocaleLowerCase('en'),brandKey:cleanBrand.toLocaleLowerCase('en'),category:category._id});
 if(duplicate)return res.status(409).json({message:'Another product with this name, brand and category already exists.'});
 Object.assign(current,{...data,name:cleanName,nameKey:cleanName.toLocaleLowerCase('en'),brand:cleanBrand,brandKey:cleanBrand.toLocaleLowerCase('en'),category:category._id});await current.save();await current.populate('category','name');await cacheDeleteByPrefix('shopsphere:products:');res.json(productOut(current));
}));
router.delete('/products/:id',protect,adminOnly,asyncHandler(async(req,res)=>{const p=await Product.findByIdAndUpdate(req.params.id,{active:false});if(!p)return res.status(404).json({message:'Product not found'});await cacheDeleteByPrefix('shopsphere:products:');res.status(204).end();}));

router.get('/products/:id/reviews',asyncHandler(async(req,res)=>{
 if(!await Product.exists({_id:req.params.id,active:true}))return res.status(404).json({message:'Product not found'});
 const reviews=await Review.find({product:req.params.id}).sort({createdAt:-1}).lean();
 const stats=await Review.aggregate([{$match:{product:new mongoose.Types.ObjectId(req.params.id)}},{$group:{_id:null,average:{$avg:'$rating'},count:{$sum:1}}}]);
 res.json({reviews:reviews.map(r=>({...r,id:r._id.toString(),userId:r.user?.toString()})),averageRating:stats[0]?.average||0,reviewCount:stats[0]?.count||0});
}));
router.post('/products/:id/reviews',protect,asyncHandler(async(req,res)=>{
 const rating=Number(req.body.rating),comment=String(req.body.comment||'').trim();
 if(!Number.isInteger(rating)||rating<1||rating>5||comment.length<3||comment.length>1200)return res.status(400).json({message:'Choose a rating and write a comment of at least 3 characters'});
 const product=await Product.findOne({_id:req.params.id,active:true});if(!product)return res.status(404).json({message:'Product not found'});
 const review=await Review.create({product:product._id,user:req.user._id,userName:req.user.name||'ShopSphere customer',rating,comment});
 res.status(201).json({id:review._id,userName:review.userName,rating,comment,createdAt:review.createdAt});
}));
router.put('/reviews/:id',protect,asyncHandler(async(req,res)=>{
 const review=await Review.findOne({_id:req.params.id,user:req.user._id});if(!review)return res.status(404).json({message:'Review not found'});
 const rating=Number(req.body.rating),comment=String(req.body.comment||'').trim();if(!Number.isInteger(rating)||rating<1||rating>5||comment.length<3||comment.length>1200)return res.status(400).json({message:'Choose a rating and write a valid comment'});
 review.rating=rating;review.comment=comment;await review.save();res.json({id:review._id,userName:review.userName,rating,comment,createdAt:review.createdAt});
}));
router.delete('/reviews/:id',protect,asyncHandler(async(req,res)=>{const review=await Review.findOneAndDelete({_id:req.params.id,user:req.user._id});if(!review)return res.status(404).json({message:'Review not found'});res.status(204).end();}));

export default router;
