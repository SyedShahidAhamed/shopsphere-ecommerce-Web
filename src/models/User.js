import mongoose from 'mongoose';
const userSchema=new mongoose.Schema({name:{type:String,required:true,trim:true,minlength:2,maxlength:100},email:{type:String,required:true,unique:true,lowercase:true,trim:true,index:true},password:{type:String,required:true,select:false},role:{type:String,enum:['USER','ADMIN'],default:'USER'},isVerified:{type:Boolean,default:false}},{timestamps:true});
export default mongoose.model('User',userSchema);
