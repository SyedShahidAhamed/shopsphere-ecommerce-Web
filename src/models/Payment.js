import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 order:{type:mongoose.Schema.Types.ObjectId,ref:'Order',required:true,unique:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
 amount:{type:Number,required:true},
 paymentMethod:{type:String,enum:['UPI','CASH_ON_DELIVERY'],required:true},
 paymentStatus:{type:String,enum:['PENDING','PENDING_VERIFICATION','SUCCESS','FAILED'],default:'PENDING'},
 transactionId:{type:String,unique:true,required:true},
 transactionReference:{type:String,default:''},
 proofDataUrl:{type:String,default:''},
 proofPublicId:{type:String,default:''},
 reviewedAt:Date,
 reviewedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'}
},{timestamps:true});
export default mongoose.model('Payment',schema);
