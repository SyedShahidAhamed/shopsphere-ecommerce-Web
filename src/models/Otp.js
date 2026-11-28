import mongoose from 'mongoose';
const schema=new mongoose.Schema({email:{type:String,required:true,unique:true,lowercase:true},name:{type:String,required:true},passwordHash:{type:String,required:true},otpHash:{type:String,required:true},expiresAt:{type:Date,required:true,index:{expires:0}},lastSentAt:{type:Date,default:Date.now},attempts:{type:Number,default:0}},{timestamps:true});
export default mongoose.model('RegistrationOtp',schema);
