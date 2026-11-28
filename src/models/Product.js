import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,maxlength:150},
 nameKey:{type:String,select:false},
 brandKey:{type:String,select:false,default:''},
 description:{type:String,default:'',maxlength:1000},
 price:{type:Number,required:true,min:0},
 stock:{type:Number,required:true,min:0,default:0},
 brand:{type:String,default:'',maxlength:100},
 imageUrl:{type:String,default:'',maxlength:500},
 active:{type:Boolean,default:true},
 category:{type:mongoose.Schema.Types.ObjectId,ref:'Category',required:true}
},{timestamps:true});
schema.pre('validate',function(next){
 this.nameKey=String(this.name||'').trim().toLocaleLowerCase('en');
 this.brandKey=String(this.brand||'').trim().toLocaleLowerCase('en');
 next();
});
schema.index({nameKey:1,brandKey:1,category:1},{unique:true,partialFilterExpression:{nameKey:{$exists:true}}});
schema.index({name:'text',description:'text',brand:'text'});
schema.index({category:1,active:1});
export default mongoose.model('Product',schema);
