'use client';

import { useEffect, useMemo, useState } from 'react';

import {
	fetchChannelData,
	fetchChannelUsage,
	fetchCyexSet,
	fetchJilTvSet,
	fetchSevenTvSet,
	fetchThirdPartyChannel
} from '@/app/actions';
import BackLink from '@/components/back-link';
import BadgeSection from '@/components/badge-section';
import Channel from '@/components/channel';
import EmoteBrowser, { BrowserSection, BrowserTab } from '@/components/emote-browser';
import SetPicker from '@/components/set-picker';
import Error from '@/components/ui/error';
import { fromTwitch, PROVIDERS } from '@/lib/providers';
import { User } from '@/types/api/tla';
import { ChannelData } from '@/types/emotes';
import {
	ChannelUsage,
	Provider,
	ProviderEmote,
	SetChannel,
	ThirdPartyChannel,
	usageKey
} from '@/types/providers';

type SetSelection = ReturnType<typeof useSetSelection>;

function groupSections(emotes: ProviderEmote[], fallback: string): BrowserSection[] {
	const groups = new Map<string, ProviderEmote[]>();

	for (const emote of emotes) {
		const title = emote.group ?? fallback;

		groups.set(title, [...(groups.get(title) ?? []), emote]);
	}

	return Array.from(groups, ([title, list]) => ({ title, emotes: list }));
}

// Selected set of a provider with emote sets (7TV, JilTV, cyex); other sets load on demand
function useSetSelection(
	channel: SetChannel | null | undefined,
	fetchSet: (setId: string) => Promise<ProviderEmote[]>
) {
	const [chosenId, setSetId] = useState<string | null>(null);
	const [loaded, setLoaded] = useState<Record<string, ProviderEmote[]>>({});

	const setId = chosenId ?? channel?.activeSetId ?? channel?.sets[0]?.id ?? null;

	const sets = useMemo(
		() => (channel?.activeSetId ? { ...loaded, [channel.activeSetId]: channel.emotes } : loaded),
		[channel, loaded]
	);

	useEffect(() => {
		if (!setId || sets[setId]) return;

		fetchSet(setId)
			.catch(() => [])
			.then((emotes) => setLoaded((current) => ({ ...current, [setId]: emotes })));
	}, [setId, sets, fetchSet]);

	return { setId, setSetId, sets, emotes: setId ? sets[setId] : undefined };
}

function buildSetTab(
	provider: Provider,
	channel: SetChannel | null | undefined,
	selection: SetSelection,
	loading: boolean
): BrowserTab {
	return {
		id: provider,
		label: PROVIDERS[provider].label,
		provider,
		sections: [{ emotes: selection.emotes ?? [] }],
		loading: loading || Boolean(selection.setId && !selection.emotes),
		header:
			channel && channel.sets.length > 0 ? (
				<SetPicker selectedId={selection.setId} sets={channel.sets} onSelect={selection.setSetId} />
			) : undefined,
		empty: channel ? 'This set is empty.' : `This channel is not on ${PROVIDERS[provider].label}.`
	};
}

export default function ChannelPageClient({ channel }: { channel: User }) {
	const [twitch, setTwitch] = useState<ChannelData | null>(null);
	const [thirdParty, setThirdParty] = useState<ThirdPartyChannel | null>(null);
	const [usage, setUsage] = useState<ChannelUsage | null>(null);
	const [error, setError] = useState<string | null>(null);

	const stvSelection = useSetSelection(thirdParty?.seventv, fetchSevenTvSet);
	const jilSelection = useSetSelection(thirdParty?.jiltv, fetchJilTvSet);
	const cyexSelection = useSetSelection(thirdParty?.cyex, fetchCyexSet);

	useEffect(() => {
		let cancelled = false;

		fetchChannelData(channel.id)
			.then((data) => !cancelled && setTwitch(data))
			.catch(() => !cancelled && setError('an unknown error occurred'));

		fetchThirdPartyChannel(channel.id)
			.then((data) => !cancelled && setThirdParty(data))
			.catch(
				() =>
					!cancelled && setThirdParty({ seventv: null, bttv: [], ffz: [], jiltv: null, cyex: null })
			);

		return () => {
			cancelled = true;
		};
	}, [channel.id]);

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

	const bttvSections = useMemo(
		() => groupSections(thirdParty?.bttv ?? [], 'Channel'),
		[thirdParty]
	);
	const ffzSections = useMemo(() => groupSections(thirdParty?.ffz ?? [], 'Channel'), [thirdParty]);

	const usageKeys = useMemo(() => {
		if (!twitch || !thirdParty) return null;

		return [
			...twitchSections.flatMap((section) => section.emotes),
			...Object.values(stvSelection.sets).flat(),
			...Object.values(jilSelection.sets).flat(),
			...Object.values(cyexSelection.sets).flat(),
			...(thirdParty.bttv ?? []),
			...(thirdParty.ffz ?? [])
		].map((emote) => usageKey(emote.provider, emote.id));
	}, [
		twitch,
		thirdParty,
		twitchSections,
		stvSelection.sets,
		jilSelection.sets,
		cyexSelection.sets
	]);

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

	const tabs: BrowserTab[] = [
		{
			id: 'twitch',
			label: 'Twitch',
			provider: 'twitch',
			sections: twitchSections,
			loading: !twitch,
			aliases: ['badges'],
			footer: badges && badgeCount > 0 ? <BadgeSection badges={badges} /> : undefined,
			empty:
				channel.isAffiliate || channel.isPartner
					? 'This channel has no Twitch emotes yet.'
					: 'Only affiliates and partners can have their own Twitch emotes.'
		},
		buildSetTab('7tv', thirdParty?.seventv, stvSelection, !thirdParty),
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
		buildSetTab('jiltv', thirdParty?.jiltv, jilSelection, !thirdParty),
		buildSetTab('cyex', thirdParty?.cyex, cyexSelection, !thirdParty)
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
