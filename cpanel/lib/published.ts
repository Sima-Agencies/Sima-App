import {eq} from 'drizzle-orm';
import {getDb} from '../db';
import {profiles,reviews} from '../db/schema';
import {publicProfileSchema,demoPublicProfile} from './profile-schema';
export async function published(slug:string){const [row]=await getDb().select().from(profiles).where(eq(profiles.slug,slug)).limit(1);if(row&&!row.published)return null;if(row)return {id:row.id,profile:publicProfileSchema.parse(JSON.parse(row.data))};if(slug==='luleka-farming-demo')return {id:'luleka-demo',profile:demoPublicProfile()};return null;}
export async function feedback(id:string){const rows=await getDb().select({id:reviews.id,name:reviews.name,rating:reviews.rating,body:reviews.body,status:reviews.status,createdAt:reviews.createdAt,updatedAt:reviews.updatedAt}).from(reviews).where(eq(reviews.profileId,id));return rows.filter(r=>r.status==='visible');}
