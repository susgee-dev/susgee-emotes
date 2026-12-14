'use client';

import Image from 'next/image';

import { IconLayers } from '@/components/icons/layers';
import { formatCompact } from '@/lib/providers';
import { cn } from '@/lib/utils';
import { ProviderEmote, UsageStat } from '@/types/providers';

export type TileSize = 'sm' | 'md' | 'lg';

const imageSizes: Record<TileSize, string> = {
	sm: 'h-10 max-w-[5rem]',
	md: 'h-14 max-w-[7rem]',
	lg: 'h-24 max-w-[11rem]'
};

type EmoteTileProps = {
	emote: ProviderEmote;
	size: TileSize;
	usage?: UsageStat;
	rank?: number;
	onOpen: (emote: ProviderEmote) => void;
};

export default function EmoteTile({ emote, size, usage, rank, onOpen }: EmoteTileProps) {
	const subtitle = emote.originalName ?? emote.owner?.name;

	return (
		<button
			className="group relative flex min-w-0 flex-col items-center gap-2 rounded-panel border border-line-soft bg-surface-panel p-3 text-center outline-none transition-colors duration-200 hover:border-primary-60 hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-ring"
			title={emote.name}
			type="button"
			onClick={() => onOpen(emote)}
		>
			{usage && (
				<span
					className={cn(
						'absolute right-2 top-2 rounded-chip px-1.5 py-0.5 text-[0.7rem] font-semibold tabular-nums',
						rank !== undefined && rank < 3
							? 'bg-primary-30 text-ink-bright'
							: 'bg-surface-inset text-ink-muted'
					)}
					title={`${usage[0].toLocaleString('en-US')} uses`}
				>
					{formatCompact(usage[0])}
				</span>
			)}
			{emote.zeroWidth && (
				<span
					className="absolute left-2 top-2 text-ink-faint"
					title="Zero-width: stacks on top of the previous emote"
				>
					<IconLayers size={14} />
				</span>
			)}
			<div className="flex flex-1 items-center justify-center pt-2">
				<Image
					unoptimized
					alt={emote.name}
					className={cn(
						'w-auto object-contain transition-transform duration-200 group-hover:scale-110',
						imageSizes[size]
					)}
					height={112}
					loading="lazy"
					src={emote.image}
					width={112}
				/>
			</div>
			<div className="flex w-full min-w-0 flex-col">
				<span className="truncate text-sm font-semibold text-ink-bright">{emote.name}</span>
				{subtitle && size !== 'sm' && (
					<span
						className={cn(
							'truncate text-xs',
							emote.originalName ? 'italic text-ink-faint' : 'text-primary'
						)}
					>
						{subtitle}
					</span>
				)}
			</div>
		</button>
	);
}
