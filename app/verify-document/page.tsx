import Link from 'next/link';
import {SignedDocumentScanner} from '../../components/signed-document-scanner';
export const metadata={title:'Verify a signed document | SIMA Business Hub'};
export default function VerifyDocument(){
  return <main className="qr-public"><Link href="/">SIMA Business Hub</Link><h1>Document verification</h1><p>Free consumer scanner</p><SignedDocumentScanner/></main>;
}
