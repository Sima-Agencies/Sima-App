import type {Metadata} from 'next';
import {PhoneInstallPage} from '../../components/phone-app';

export const metadata: Metadata = {
  title: 'Install SIMA Business Hub on your phone',
  description: 'Add SIMA Business Hub to your Android or iPhone home screen and open your existing business workspace in one tap.',
};

export default function InstallPage() {return <PhoneInstallPage/>;}
