import mongoose from 'mongoose';
const schema=new mongoose.Schema({name:{type:String,required:true,trim:true,unique:true,maxlength:100},description:{type:String,default:'',maxlength:255},active:{type:Boolean,default:true}},{timestamps:true});
export default mongoose.model('Category',schema);
