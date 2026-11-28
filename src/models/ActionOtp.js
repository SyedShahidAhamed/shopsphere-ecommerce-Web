import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 email:{type:String,required:true,lowercase:true,trim:true,index:true},
 purpose:{type:String,enum:['PASSWORD_RESET','ORDER_CONFIRMATION'],required:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
 otpHash:{type:String,required:true},
 expiresAt:{type:Date,required:true,index:{expires:0}},
 lastSentAt:{type:Date,default:Date.now},
 attempts:{type:Number,default:0},
 payload:{type:mongoose.Schema.Types.Mixed}
},{timestamps:true});
schema.index({email:1,purpose:1},{unique:true});
export default mongoose.model('ActionOtp',schema);
