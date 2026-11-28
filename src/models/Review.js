import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 product:{type:mongoose.Schema.Types.ObjectId,ref:'Product',required:true,index:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
 userName:{type:String,required:true},
 rating:{type:Number,required:true,min:1,max:5},
 comment:{type:String,required:true,trim:true,maxlength:1200}
},{timestamps:true});
schema.index({product:1,user:1},{unique:true});
export default mongoose.model('Review',schema);
