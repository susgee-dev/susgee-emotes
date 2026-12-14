import BaseApi from './base';

import { Provider } from '@/types/providers';

export type UsageItem = {
	platform: Provider;
	emoteId: string;
	emoteName: string;
	useCount: number;
	url: string;
	emoteActive: boolean;
	lastUsed: string;
};

type UsageResponse = {
	total: number;
	items: UsageItem[];
};

class Susgee extends BaseApi {
	constructor() {
		super('https://api.susgee.dev/v1/');
	}

	async getChannelUsage(channelId: string): Promise<UsageResponse | null> {
		return this.fetch<UsageResponse>(`emotes/usage/channels/by-id/${channelId}`);
	}

	async getGlobalUsage(): Promise<UsageResponse | null> {
		return this.fetch<UsageResponse>('emotes/usage/global?limit=500');
	}
}

const susgee = new Susgee();

export default susgee;
