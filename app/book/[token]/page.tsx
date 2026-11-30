import {PublicBooking} from '../../../components/public-booking';
export default async function Page({params}:{params:Promise<{token:string}>}){return <PublicBooking token={(await params).token}/>}
