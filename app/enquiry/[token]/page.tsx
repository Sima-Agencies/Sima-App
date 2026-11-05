import {EnquiryForm} from '../../../components/enquiry-form';
export default async function Page({params}:{params:Promise<{token:string}>}){return <EnquiryForm token={(await params).token}/>;}
