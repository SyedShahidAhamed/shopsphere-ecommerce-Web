import mongoose from 'mongoose';
const schema=new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,ref:'User',unique:true,required:true},items:[{product:{type:mongoose.Schema.Types.ObjectId,ref:'Product',required:true},quantity:{type:Number,min:1,required:true}}]},{timestamps:true});
export default mongoose.model('Cart',schema);
