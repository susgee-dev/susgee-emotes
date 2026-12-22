import Link from 'next/link';

import ProviderMark from '@/components/provider-mark';
import SearchChannel from '@/components/search-channel';
import { Heading } from '@/components/ui/heading';
import { Provider } from '@/types/providers';

const providers: Provider[] = ['twitch', '7tv', 'bttv', 'ffz', 'jiltv', 'cyex'];

export default function HomePage() {
	return (
		<div className="flex flex-col gap-8 pt-16">
			<main className="mx-auto flex w-full max-w-[35rem] flex-1 flex-col gap-5 p-4">
				<div className="flex flex-col gap-3">
					<Heading as="h1" variant="compact">
						Every emote in <span className="gradient-text">one place</span>
					</Heading>
					<p className="text-ink-muted">
						Twitch, 7TV, BetterTTV, FrankerFaceZ, JilTV and cyex emotes of any channel, with how
						often chat actually uses them.
					</p>
				</div>
				<SearchChannel />
				<div className="flex flex-wrap items-center gap-2">
					{providers.map((provider) => (
						<ProviderMark key={provider} provider={provider} />
					))}
					<Link
						className="ml-auto text-sm text-primary transition-opacity hover:opacity-80"
						href="/global"
					>
						Browse global emotes
					</Link>
				</div>
			</main>
		</div>
	);
}
