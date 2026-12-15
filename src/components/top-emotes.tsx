'use client';

import Image from 'next/image';

import { IconFlame } from '@/components/icons/flame';
import ProviderMark from '@/components/provider-mark';
import { formatCompact, formatFull } from '@/lib/providers';
import { cn } from '@/lib/utils';
import { TopEmote } from '@/types/providers';

type TopEmotesProps = {
	title: string;
	items: TopEmote[];
	onOpen: (key: string) => void;
};

export default function TopEmotes({ title, items, onOpen }: TopEmotesProps) {
	const max = items[0]?.count ?? 1;

	return (
		<section className="flex flex-col gap-3">
			<h2 className="flex items-center gap-2 text-xl font-bold text-ink-bright">
				<span className="text-primary">
					<IconFlame size={20} />
				</span>
				{title}
			</h2>
			<ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
				{items.map((item, index) => (
					<li key={item.key}>
						<button
							className={cn(
								'group relative flex w-full items-center gap-3 overflow-hidden rounded-control border bg-surface-panel p-2.5 text-left transition-colors hover:bg-surface-raised',
								index === 0 ? 'border-primary-60' : 'border-line-soft hover:border-line-strong'
							)}
							title={`${item.name}: ${formatFull(item.count)} uses`}
							type="button"
							onClick={() => onOpen(item.key)}
						>
							<span
								aria-hidden="true"
								className="absolute inset-y-0 left-0 bg-primary-10"
								style={{ width: `${Math.max(6, (item.count / max) * 100)}%` }}
							/>
							<span className="relative w-5 shrink-0 text-center text-sm font-bold tabular-nums text-ink-faint">
								{index + 1}
							</span>
							<Image
								unoptimized
								alt={item.name}
								className="relative size-9 shrink-0 object-contain transition-transform group-hover:scale-110"
								height={36}
								src={item.image}
								width={36}
							/>
							<span className="relative flex min-w-0 flex-col">
								<span className="truncate text-sm font-semibold text-ink-bright">{item.name}</span>
								<span className="flex items-center gap-1.5 text-xs text-ink-muted">
									<span className="tabular-nums">{formatCompact(item.count)}</span>
									<ProviderMark bare label="hide" provider={item.provider} />
								</span>
							</span>
						</button>
					</li>
				))}
			</ol>
		</section>
	);
}
