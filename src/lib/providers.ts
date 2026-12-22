import { Emote } from '@/types/api/tla';
import { Provider, ProviderEmote } from '@/types/providers';

export const PROVIDERS: Record<Provider, { label: string; short: string; color: string }> = {
	twitch: { label: 'Twitch', short: 'Twitch', color: '#9146ff' },
	'7tv': { label: '7TV', short: '7TV', color: '#29b6f6' },
	bttv: { label: 'BetterTTV', short: 'BTTV', color: '#d50014' },
	ffz: { label: 'FrankerFaceZ', short: 'FFZ', color: '#c8c8d0' },
	jiltv: { label: 'JilTV', short: 'JilTV', color: '#f4f4f5' },
	cyex: { label: 'cyex', short: 'cyex', color: '#145aff' }
};

export function fromTwitch(emote: Emote, group?: string): ProviderEmote {
	const base = `https://static-cdn.jtvnw.net/emoticons/v2/${emote.id}/default/dark`;

	return {
		id: emote.id,
		name: emote.name,
		provider: 'twitch',
		image: `${base}/3.0`,
		images: [`${base}/1.0`, `${base}/2.0`, `${base}/3.0`],
		animated: false,
		zeroWidth: false,
		link: `/emote/${emote.id}`,
		group: group ?? emote.description
	};
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en-US');

export function formatCompact(value: number): string {
	return compact.format(value);
}

export function formatFull(value: number): string {
	return full.format(value);
}

export function formatRelative(iso: string): string {
	const diff = Date.now() - new Date(iso).getTime();
	const minutes = Math.round(diff / 60000);

	if (minutes < 1) return 'just now';
	if (minutes < 60) return `${minutes}m ago`;

	const hours = Math.round(minutes / 60);

	if (hours < 24) return `${hours}h ago`;

	const days = Math.round(hours / 24);

	if (days < 31) return `${days}d ago`;

	return new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium' });
}
