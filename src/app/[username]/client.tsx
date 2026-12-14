'use client';

import { useEffect, useMemo, useState } from 'react';

import {
	fetchChannelData,
	fetchChannelUsage,
	fetchSevenTvSet,
	fetchThirdPartyChannel
} from '@/app/actions';
import BackLink from '@/components/back-link';
import BadgeSection from '@/components/badge-section';
import Channel from '@/components/channel';
import EmoteBrowser, { BrowserSection, BrowserTab } from '@/components/emote-browser';
import SetPicker from '@/components/set-picker';
import Error from '@/components/ui/error';
import { fromTwitch } from '@/lib/providers';
import { User } from '@/types/api/tla';
import { ChannelData } from '@/types/emotes';
import { ChannelUsage, ProviderEmote, ThirdPartyChannel, usageKey } from '@/types/providers';

function groupSections(emotes: ProviderEmote[], fallback: string): BrowserSection[] {
	const groups = new Map<string, ProviderEmote[]>();

	for (const emote of emotes) {
		const title = emote.group ?? fallback;

		groups.set(title, [...(groups.get(title) ?? []), emote]);
	}

	return Array.from(groups, ([title, list]) => ({ title, emotes: list }));
}

export default function ChannelPageClient({ channel }: { channel: User }) {
	const [twitch, setTwitch] = useState<ChannelData | null>(null);
	const [thirdParty, setThirdParty] = useState<ThirdPartyChannel | null>(null);
	const [usage, setUsage] = useState<ChannelUsage | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [setId, setSetId] = useState<string | null>(null);
	const [sets, setSets] = useState<Record<string, ProviderEmote[]>>({});

	useEffect(() => {
		let cancelled = false;

		fetchChannelData(channel.id)
			.then((data) => !cancelled && setTwitch(data))
			.catch(() => !cancelled && setError('an unknown error occurred'));

		fetchThirdPartyChannel(channel.id)
			.then((data) => {
				if (cancelled) return;

				setThirdParty(data);

				if (data.seventv?.activeSetId) {
					setSetId(data.seventv.activeSetId);
					setSets({ [data.seventv.activeSetId]: data.seventv.emotes });
				} else if (data.seventv?.sets[0]) {
					setSetId(data.seventv.sets[0].id);
				}
			})
			.catch(() => !cancelled && setThirdParty({ seventv: null, bttv: [], ffz: [] }));

		return () => {
			cancelled = true;
		};
	}, [channel.id]);

	useEffect(() => {
		if (!setId || sets[setId]) return;

		fetchSevenTvSet(setId)
			.catch(() => [])
			.then((emotes) => setSets((current) => ({ ...current, [setId]: emotes })));
	}, [setId, sets]);

	const twitchSections = useMemo<BrowserSection[]>(() => {
		const emotes = twitch?.emotes.twitch;

		if (!emotes) return [];

		return [
			{ title: 'Follower', emotes: emotes.follower.map((e) => fromTwitch(e, 'Follower')) },
			{ title: 'Tier 1', emotes: emotes.tier1.map((e) => fromTwitch(e, 'Tier 1 subscription')) },
			{ title: 'Tier 2', emotes: emotes.tier2.map((e) => fromTwitch(e, 'Tier 2 subscription')) },
			{ title: 'Tier 3', emotes: emotes.tier3.map((e) => fromTwitch(e, 'Tier 3 subscription')) },
			{ title: 'Bits', emotes: emotes.bits.map((e) => fromTwitch(e)) }
		];
	}, [twitch]);

	const stvEmotes = setId ? sets[setId] : undefined;
	const bttvSections = useMemo(
		() => groupSections(thirdParty?.bttv ?? [], 'Channel'),
		[thirdParty]
	);
	const ffzSections = useMemo(() => groupSections(thirdParty?.ffz ?? [], 'Channel'), [thirdParty]);

	const usageKeys = useMemo(() => {
		if (!twitch || !thirdParty) return null;

		return [
			...twitchSections.flatMap((section) => section.emotes),
			...Object.values(sets).flat(),
			...(thirdParty.bttv ?? []),
			...(thirdParty.ffz ?? [])
		].map((emote) => usageKey(emote.provider, emote.id));
	}, [twitch, thirdParty, twitchSections, sets]);

	useEffect(() => {
		if (!usageKeys) return;

		let cancelled = false;

		fetchChannelUsage(channel.id, usageKeys)
			.then((result) => !cancelled && setUsage(result))
			.catch(() => null);

		return () => {
			cancelled = true;
		};
	}, [channel.id, usageKeys]);

	if (error) {
		return <Error message={error} title="Error Loading Channel" type="notFound" />;
	}

	const badges = twitch?.badges.twitch;
	const badgeCount = (badges?.subscriber.length ?? 0) + (badges?.bits.length ?? 0);
	const stv = thirdParty?.seventv;

	const tabs: BrowserTab[] = [
		{
			id: 'twitch',
			label: 'Twitch',
			provider: 'twitch',
			sections: twitchSections,
			loading: !twitch,
			empty:
				channel.isAffiliate || channel.isPartner
					? 'This channel has no Twitch emotes yet.'
					: 'Only affiliates and partners can have their own Twitch emotes.'
		},
		{
			id: '7tv',
			label: '7TV',
			provider: '7tv',
			sections: [{ emotes: stvEmotes ?? [] }],
			loading: !thirdParty || Boolean(setId && !stvEmotes),
			header:
				stv && stv.sets.length > 0 ? (
					<SetPicker selectedId={setId} sets={stv.sets} onSelect={setSetId} />
				) : undefined,
			empty: stv ? 'This set is empty.' : 'This channel is not on 7TV.'
		},
		{
			id: 'bttv',
			label: 'BetterTTV',
			provider: 'bttv',
			sections: bttvSections,
			loading: !thirdParty,
			empty: 'This channel has no BetterTTV emotes.'
		},
		{
			id: 'ffz',
			label: 'FrankerFaceZ',
			provider: 'ffz',
			sections: ffzSections,
			loading: !thirdParty,
			empty: 'This channel has no FrankerFaceZ emotes.'
		},
		{
			id: 'badges',
			label: 'Badges',
			sections: [],
			loading: !twitch,
			count: badgeCount,
			content:
				badges && badgeCount > 0 ? (
					<BadgeSection badges={badges} />
				) : (
					<p className="py-12 text-center text-ink-muted">This channel has no custom badges.</p>
				),
			empty: 'This channel has no custom badges.'
		}
	];

	return (
		<>
			<BackLink />
			<Channel channel={channel} />
			<EmoteBrowser
				tabs={tabs}
				topTitle="Most used in this chat"
				usage={usage}
				usageScope="this chat"
			/>
		</>
	);
}
