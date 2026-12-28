import 'server-only';
import { zaloContact } from './contact';
import { serverApi } from './server-api';
import type { StoreSettings } from './types';

export const getStoreSettings = () => serverApi<StoreSettings>('/store/settings', { revalidate: 300 });

export const getZalo = async () => zaloContact((await getStoreSettings())?.social?.zalo);
