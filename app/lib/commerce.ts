import {z} from 'zod';
const id=z.string().min(1).max(100);
export const productSchema=z.object({id,name:z.string().trim().min(1).max(160),sku:z.string().max(80).default(''),description:z.string().max(1000).default(''),unit:z.string().max(40).default('each'),cost:z.number().min(0).max(1e9).default(0),price:z.number().min(0).max(1e9).default(0),openingStock:z.number().min(0).max(1e9).default(0),reorderAt:z.number().min(0).max(1e9).default(0),supplierId:z.string().max(100).default(''),customerIds:z.array(id).max(500).optional(),active:z.boolean().default(true),createdAt:z.string().max(40)});
export const stockMovementSchema=z.object({id,productId:id,quantity:z.number().min(-1e9).max(1e9).refine(n=>n!==0),reason:z.enum(['purchase','sale','adjustment','return']),note:z.string().max(500).default(''),date:z.string().max(40)});
export const marketQuestionSchema=z.object({id,topic:z.string().trim().min(1).max(160),question:z.string().trim().min(1).max(300),audience:z.string().max(160).default(''),channel:z.enum(['Website','Social media','Sales conversation','Customer survey']).default('Website'),status:z.enum(['idea','planned','published']).default('idea'),createdAt:z.string().max(40)});
export type Product=z.infer<typeof productSchema>;
export type StockMovement=z.infer<typeof stockMovementSchema>;
export type MarketQuestion=z.infer<typeof marketQuestionSchema>;
export function stockOnHand(product:Product,movements:StockMovement[]){return product.openingStock+movements.filter(m=>m.productId===product.id).reduce((sum,m)=>sum+m.quantity,0)}
export function stockTracked(product:Product,movements:StockMovement[]){return product.openingStock>0||product.reorderAt>0||movements.some(m=>m.productId===product.id)}
export function grossMargin(product:Pick<Product,'cost'|'price'>){return product.price>0?Math.round((product.price-product.cost)/product.price*100):0}
export function questionIdeas(topic:string){const clean=topic.trim();if(!clean)return [];return [`What does ${clean} cost?`,`How do I choose the right ${clean}?`,`What should I ask before buying ${clean}?`,`What are the common mistakes with ${clean}?`,`Where can I find ${clean} near me?`];}
