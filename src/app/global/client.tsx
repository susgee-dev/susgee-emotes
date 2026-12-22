'use client';

import { useEffect, useMemo, useState } from 'react';

import { fetchGlobalEmotes, fetchGlobalUsage, fetchThirdPartyGlobals } from '@/app/actions';
import BackLink from '@/components/back-link';
import EmoteBrowser, { BrowserTab } from '@/components/emote-browser';
import { Heading } from '@/components/ui/heading';
import { fromTwitch } from '@/lib/providers';
import { GlobalData } from '@/types/emotes';
import { ChannelUsage, ThirdPartyGlobals, usageKey } from '@/types/providers';

export default function GlobalEmotesClient() {
	const [twitch, setTwitch] = useState<GlobalData | null>(null);
	const [thirdParty, setThirdParty] = useState<ThirdPartyGlobals | null>(null);
	const [usage, setUsage] = useState<ChannelUsage | null>(null);

	useEffect(() => {
		fetchGlobalEmotes()
			.then(setTwitch)
			.catch(() => setTwitch({ emotes: { twitch: null } }));
		fetchThirdPartyGlobals()
			.then(setThirdParty)
			.catch(() => setThirdParty({ seventv: [], bttv: [], ffz: [], jiltv: [], cyex: [] }));
	}, []);

	const twitchSections = useMemo(() => {
		const emotes = twitch?.emotes.twitch;

		if (!emotes) return [];

		return [
			{ title: 'Global', emotes: emotes.global.map((e) => fromTwitch(e, 'Global')) },
			{ title: 'Turbo', emotes: emotes.turbo.map((e) => fromTwitch(e, 'Turbo')) },
			{ title: 'Prime', emotes: emotes.prime.map((e) => fromTwitch(e, 'Prime')) },
			{ title: 'Hype Train', emotes: emotes.hypeTrain.map((e) => fromTwitch(e, 'Hype Train')) }
		];
	}, [twitch]);

	useEffect(() => {
		if (!twitch || !thirdParty) return;

		const keys = [
			...twitchSections.flatMap((section) => section.emotes),
			...thirdParty.seventv,
			...thirdParty.bttv,
			...thirdParty.ffz,
			...thirdParty.jiltv,
			...thirdParty.cyex
		].map((emote) => usageKey(emote.provider, emote.id));

		fetchGlobalUsage(keys)
			.then(setUsage)
			.catch(() => null);
	}, [twitch, thirdParty, twitchSections]);

	const tabs: BrowserTab[] = [
		{
			id: 'twitch',
			label: 'Twitch',
			provider: 'twitch',
			sections: twitchSections,
			loading: !twitch,
			empty: 'Could not load the Twitch global emotes.'
		},
		{
			id: '7tv',
			label: '7TV',
			provider: '7tv',
			sections: [{ emotes: thirdParty?.seventv ?? [] }],
			loading: !thirdParty,
			empty: 'Could not load the 7TV global emotes.'
		},
		{
			id: 'bttv',
			label: 'BetterTTV',
			provider: 'bttv',
			sections: [{ emotes: thirdParty?.bttv ?? [] }],
			loading: !thirdParty,
			empty: 'Could not load the BetterTTV global emotes.'
		},
		{
			id: 'ffz',
			label: 'FrankerFaceZ',
			provider: 'ffz',
			sections: [{ emotes: thirdParty?.ffz ?? [] }],
			loading: !thirdParty,
			empty: 'Could not load the FrankerFaceZ global emotes.'
		},
		{
			id: 'jiltv',
			label: 'JilTV',
			provider: 'jiltv',
			sections: [{ emotes: thirdParty?.jiltv ?? [] }],
			loading: !thirdParty,
			empty: 'Could not load the JilTV global emotes.'
		},
		{
			id: 'cyex',
			label: 'cyex',
			provider: 'cyex',
			sections: [{ emotes: thirdParty?.cyex ?? [] }],
			loading: !thirdParty,
			empty: 'Could not load the cyex global emotes.'
		}
	];

	return (
		<>
			<BackLink />
			<Heading as="h1" variant="compact">
				Global Emotes
			</Heading>
			<EmoteBrowser
				tabs={tabs}
				topTitle="Most used globals"
				usage={usage}
				usageScope="all tracked chats"
			/>
		</>
	);
}
