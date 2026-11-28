import {Router} from 'express';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';import crypto from 'crypto';import User from '../models/User.js';import Otp from '../models/Otp.js';import ActionOtp from '../models/ActionOtp.js';import {sendOtpEmail,sendActionOtpEmail} from '../services/email.js';import {asyncHandler} from '../utils/asyncHandler.js';
const router=Router();const tokenFor=u=>jwt.sign({sub:u._id.toString(),email:u.email,roles:[`ROLE_${u.role}`],role:u.role},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'1d'});const hashOtp=otp=>crypto.createHash('sha256').update(otp).digest('hex');
router.post('/register/request-otp',asyncHandler(async(req,res)=>{const {name,email,password}=req.body;if(!name||name.trim().length<2||!email||!/^\S+@\S+\.\S+$/.test(email)||!password||password.length<6)return res.status(400).json({message:'Enter a valid name, email and password (minimum 6 characters)'});const normalized=email.toLowerCase().trim();if(await User.exists({email:normalized}))return res.status(409).json({message:'An account with this email already exists'});let existing=await Otp.findOne({email:normalized});const resendSeconds=Number(process.env.OTP_RESEND_SECONDS||60);if(existing&&Date.now()-existing.lastSentAt.getTime()<resendSeconds*1000)return res.status(429).json({message:`Please wait ${Math.ceil((resendSeconds*1000-(Date.now()-existing.lastSentAt.getTime()))/1000)} seconds before requesting another code`});const otp=String(crypto.randomInt(100000,1000000));const passwordHash=await bcrypt.hash(password,12);const expiresAt=new Date(Date.now()+Number(process.env.OTP_EXPIRES_MINUTES||10)*60000);await Otp.findOneAndUpdate({email:normalized},{email:normalized,name:name.trim(),passwordHash,otpHash:hashOtp(otp),expiresAt,lastSentAt:new Date(),attempts:0},{upsert:true,new:true,setDefaultsOnInsert:true});await sendOtpEmail(normalized,name.trim(),otp);res.status(200).json({success:true,message:'Verification code sent to your email',email:normalized,expiresIn:Number(process.env.OTP_EXPIRES_MINUTES||10)*60});}));
router.post('/register/verify-otp',asyncHandler(async(req,res)=>{const email=String(req.body.email||'').toLowerCase().trim(),otp=String(req.body.otp||'').trim();const record=await Otp.findOne({email});if(!record||record.expiresAt<Date.now())return res.status(400).json({message:'Verification code expired. Request a new code'});if(record.attempts>=5){await Otp.deleteOne({_id:record._id});return res.status(429).json({message:'Too many incorrect attempts. Request a new code'});}if(!/^\d{6}$/.test(otp)||!crypto.timingSafeEqual(Buffer.from(hashOtp(otp)),Buffer.from(record.otpHash))){record.attempts++;await record.save();return res.status(400).json({message:'Incorrect verification code'});}if(await User.exists({email}))return res.status(409).json({message:'An account with this email already exists'});const user=await User.create({name:record.name,email,password:record.passwordHash,role:'USER',isVerified:true});await Otp.deleteOne({_id:record._id});res.status(201).json({success:true,message:'Email verified and account created',token:tokenFor(user),user:{id:user._id,name:user.name,email:user.email,role:user.role}});}));
router.post('/register/resend-otp',asyncHandler(async(req,res)=>{const email=String(req.body.email||'').toLowerCase().trim();const record=await Otp.findOne({email});if(!record)return res.status(404).json({message:'Registration session not found. Start registration again'});const seconds=Number(process.env.OTP_RESEND_SECONDS||60),wait=seconds*1000-(Date.now()-record.lastSentAt.getTime());if(wait>0)return res.status(429).json({message:`Please wait ${Math.ceil(wait/1000)} seconds before requesting another code`});const otp=String(crypto.randomInt(100000,1000000));record.otpHash=hashOtp(otp);record.expiresAt=new Date(Date.now()+Number(process.env.OTP_EXPIRES_MINUTES||10)*60000);record.lastSentAt=new Date();record.attempts=0;await record.save();await sendOtpEmail(email,record.name,otp);res.json({success:true,message:'A new verification code has been sent'});}));

router.post('/forgot-password/request-otp',asyncHandler(async(req,res)=>{
 const email=String(req.body.email||'').toLowerCase().trim();
 if(!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({message:'Enter a valid email address'});
 const user=await User.findOne({email});
 if(!user)return res.status(404).json({message:'No account was found with this email address'});
 const purpose='PASSWORD_RESET',existing=await ActionOtp.findOne({email,purpose});
 const wait=Number(process.env.OTP_RESEND_SECONDS||60)*1000-(Date.now()-(existing?.lastSentAt?.getTime()||0));
 if(existing&&wait>0)return res.status(429).json({message:`Please wait ${Math.ceil(wait/1000)} seconds before requesting another code`});
 const otp=String(crypto.randomInt(100000,1000000));
 await ActionOtp.findOneAndUpdate({email,purpose},{email,purpose,user:user._id,otpHash:hashOtp(otp),expiresAt:new Date(Date.now()+Number(process.env.OTP_EXPIRES_MINUTES||10)*60000),lastSentAt:new Date(),attempts:0},{upsert:true,new:true,setDefaultsOnInsert:true});
 await sendActionOtpEmail(email,user.name,otp,purpose);
 res.json({success:true,message:'Password reset code sent',email});
}));
router.post('/forgot-password/verify-otp',asyncHandler(async(req,res)=>{
 const email=String(req.body.email||'').toLowerCase().trim(),otp=String(req.body.otp||'').trim();
 const record=await ActionOtp.findOne({email,purpose:'PASSWORD_RESET'});
 if(!record||record.expiresAt<Date.now())return res.status(400).json({message:'Code expired. Request a new one'});
 if(record.attempts>=5){await record.deleteOne();return res.status(429).json({message:'Too many attempts. Request a new code'});}
 if(!/^\d{6}$/.test(otp)||!crypto.timingSafeEqual(Buffer.from(hashOtp(otp)),Buffer.from(record.otpHash))){record.attempts++;await record.save();return res.status(400).json({message:'Incorrect verification code'});}
 record.payload={verified:true,verifiedAt:new Date()};record.expiresAt=new Date(Date.now()+5*60000);await record.save();
 res.json({success:true,message:'Code verified. You can now set a new password'});
}));
router.post('/forgot-password/reset',asyncHandler(async(req,res)=>{
 const email=String(req.body.email||'').toLowerCase().trim(),password=String(req.body.password||'');
 if(password.length<8)return res.status(400).json({message:'Password must contain at least 8 characters'});
 const record=await ActionOtp.findOne({email,purpose:'PASSWORD_RESET'});
 if(!record||!record.payload?.verified||record.expiresAt<Date.now())return res.status(400).json({message:'Verify a fresh OTP before resetting your password'});
 const user=await User.findOne({email});if(!user)return res.status(404).json({message:'Account not found'});
 const passwordHash=await bcrypt.hash(password,12);await User.updateOne({_id:user._id},{$set:{password:passwordHash}});await ActionOtp.deleteOne({_id:record._id});
 res.json({success:true,message:'Password updated successfully. Please sign in'});
}));

router.post('/register',asyncHandler(async(req,res)=>res.status(400).json({message:'Email verification is required. Use /register/request-otp then /register/verify-otp'})));
router.post('/login',asyncHandler(async(req,res)=>{const email=String(req.body.email||'').toLowerCase().trim(),password=String(req.body.password||'');const user=await User.findOne({email}).select('+password');if(!user)return res.status(401).json({message:'Invalid email or password'});const stored=String(user.password||'');const isBcrypt=/^\$2[aby]\$/.test(stored);const valid=isBcrypt?await bcrypt.compare(password,stored):password===stored;if(!valid)return res.status(401).json({message:'Invalid email or password'});if(!isBcrypt){user.password=await bcrypt.hash(password,12);await user.save();}if(!user.isVerified)return res.status(403).json({message:'Please verify your email before signing in'});res.json({token:tokenFor(user),user:{id:user._id,name:user.name,email:user.email,role:user.role}});}));
export default router;
