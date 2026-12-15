'use client';

import { Input } from '@heroui/input';
import { useSearchParams } from 'next/navigation';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import EmoteDialog from '@/components/emote-dialog';
import EmoteTile, { TileSize } from '@/components/emote-tile';
import { IconFlame } from '@/components/icons/flame';
import { IconSearch } from '@/components/icons/search';
import LoadingSpinner from '@/components/loading-spinner';
import ProviderMark from '@/components/provider-mark';
import TopEmotes from '@/components/top-emotes';
import { cn } from '@/lib/utils';
import { ChannelUsage, Provider, ProviderEmote, usageKey } from '@/types/providers';

export type BrowserSection = {
	title?: string;
	emotes: ProviderEmote[];
};

export type BrowserTab = {
	id: string;
	label: ReactNode;
	provider?: Provider;
	sections: BrowserSection[];
	loading?: boolean;
	header?: ReactNode;
	content?: ReactNode;
	// Rendered below the emote sections, hidden while searching
	footer?: ReactNode;
	// Old tab ids that should still open this tab
	aliases?: string[];
	count?: number;
	empty: string;
};

type SortMode = 'default' | 'usage' | 'name';

type EmoteBrowserProps = {
	tabs: BrowserTab[];
	usage: ChannelUsage | null;
	usageScope: string;
	topTitle: string;
};

const gridColumns: Record<TileSize, string> = {
	sm: 'grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]',
	md: 'grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]',
	lg: 'grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))]'
};

function Segmented<T extends string>({
	value,
	options,
	onChange
}: {
	value: T;
	options: { value: T; label: ReactNode; disabled?: boolean; title?: string }[];
	onChange: (value: T) => void;
}) {
	return (
		<div className="flex rounded-control border border-line bg-surface-inset p-1">
			{options.map((option) => (
				<button
					key={option.value}
					className={cn(
						'flex items-center gap-1.5 rounded-chip px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
						value === option.value
							? 'bg-surface-raised text-ink-bright shadow'
							: 'text-ink-muted hover:text-ink-bright'
					)}
					disabled={option.disabled}
					title={option.title}
					type="button"
					onClick={() => onChange(option.value)}
				>
					{option.label}
				</button>
			))}
		</div>
	);
}

function setParam(key: string, value: string | null) {
	const url = new URL(window.location.href);

	if (value === null) url.searchParams.delete(key);
	else url.searchParams.set(key, value);

	window.history.replaceState(null, '', url);
}

export default function EmoteBrowser({ tabs, usage, usageScope, topTitle }: EmoteBrowserProps) {
	const searchParams = useSearchParams();
	const [query, setQuery] = useState('');
	const [sort, setSort] = useState<SortMode>('default');
	const [size, setSize] = useState<TileSize>('md');
	const [selectedTab, setSelectedTab] = useState<string | null>(searchParams.get('tab'));
	const [openKey, setOpenKey] = useState<string | null>(searchParams.get('emote'));
	const [stuck, setStuck] = useState(false);
	const sentinelRef = useRef<HTMLDivElement>(null);

	// The toolbar only needs its backdrop once it sticks to the top over scrolling emotes
	useEffect(() => {
		const sentinel = sentinelRef.current;

		if (!sentinel) return;

		const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting));

		observer.observe(sentinel);

		return () => observer.disconnect();
	}, []);

	const hasUsage = Boolean(usage?.available && Object.keys(usage.counts).length);
	const counts = usage?.counts ?? {};
	const needle = query.trim().toLowerCase();

	const allEmotes = useMemo(() => {
		const map = new Map<string, ProviderEmote>();

		for (const tab of tabs) {
			for (const section of tab.sections) {
				for (const emote of section.emotes) {
					map.set(usageKey(emote.provider, emote.id), emote);
				}
			}
		}

		return map;
	}, [tabs]);

	const prepared = useMemo(
		() =>
			tabs.map((tab) => {
				const sections = tab.sections.map((section) => {
					let emotes = needle
						? section.emotes.filter((emote) => emote.name.toLowerCase().includes(needle))
						: section.emotes;

					if (sort === 'name') {
						emotes = [...emotes].sort((a, b) => a.name.localeCompare(b.name));
					} else if (sort === 'usage') {
						const used = (emote: ProviderEmote) =>
							counts[usageKey(emote.provider, emote.id)]?.[0] ?? -1;

						emotes = [...emotes].sort((a, b) => used(b) - used(a));
					}

					return { ...section, emotes };
				});

				return {
					...tab,
					sections,
					shown: sections.reduce((sum, section) => sum + section.emotes.length, 0),
					total: tab.count ?? tab.sections.reduce((sum, section) => sum + section.emotes.length, 0)
				};
			}),
		[tabs, needle, sort, counts]
	);

	const activeTab =
		prepared.find((tab) => tab.id === selectedTab) ??
		prepared.find((tab) => selectedTab && tab.aliases?.includes(selectedTab)) ??
		prepared.find((tab) => tab.total > 0 && !tab.content) ??
		prepared[0];

	const openEmote = useCallback((emote: ProviderEmote) => {
		const key = `${emote.provider}:${emote.id}`;

		setOpenKey(key);
		setParam('emote', key);
	}, []);

	const resolvedEmote = useMemo(() => {
		if (!openKey) return null;

		if (allEmotes.has(openKey)) return allEmotes.get(openKey)!;

		const legacy = allEmotes.get(usageKey('twitch', openKey));

		if (legacy) return legacy;

		const top = usage?.top.find((item) => item.key === openKey);

		if (!top) return null;

		return {
			id: top.id,
			name: top.name,
			provider: top.provider,
			image: top.image,
			images: [top.image],
			animated: false,
			zeroWidth: false
		} satisfies ProviderEmote;
	}, [openKey, allEmotes, usage]);

	const rankOf = useMemo(() => {
		const ranks = new Map<string, number>();

		usage?.top.forEach((item, index) => ranks.set(item.key, index));

		return ranks;
	}, [usage]);

	return (
		<div className="flex flex-col gap-6">
			{usage?.available && usage.top.length > 0 && (
				<TopEmotes
					items={usage.top}
					title={topTitle}
					onOpen={(key) => {
						setOpenKey(key);
						setParam('emote', key);
					}}
				/>
			)}

			<div ref={sentinelRef} aria-hidden="true" className="-mb-6 h-0" />
			<div
				className={cn(
					'sticky top-0 z-20 -mx-4 flex flex-col gap-3 px-4 py-3 transition-colors md:flex-row md:items-center',
					stuck && 'bg-[rgb(var(--sg-rgb-surface-canvas)/0.85)] backdrop-blur-md'
				)}
			>
				<Input
					isClearable
					aria-label="Search emotes"
					className="md:flex-1"
					color="primary"
					name="search-emotes"
					placeholder="Search all emotes"
					radius="sm"
					startContent={<IconSearch size={18} />}
					type="text"
					value={query}
					variant="bordered"
					onClear={() => setQuery('')}
					onValueChange={setQuery}
				/>
				<div className="flex flex-wrap gap-2">
					<Segmented
						options={[
							{ value: 'default', label: 'Default' },
							{
								value: 'usage',
								label: (
									<>
										<IconFlame size={15} />
										Most used
									</>
								),
								disabled: !hasUsage,
								title: hasUsage ? undefined : 'Susgeebot does not track this chat'
							},
							{ value: 'name', label: 'A-Z' }
						]}
						value={sort}
						onChange={setSort}
					/>
					<Segmented
						options={[
							{ value: 'sm', label: 'S', title: 'Small tiles' },
							{ value: 'md', label: 'M', title: 'Medium tiles' },
							{ value: 'lg', label: 'L', title: 'Large tiles' }
						]}
						value={size}
						onChange={setSize}
					/>
				</div>
			</div>

			<div className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface-panel">
				<div className="flex gap-1 overflow-x-auto border-b border-line px-2" role="tablist">
					{prepared.map((tab) => (
						<button
							key={tab.id}
							aria-selected={tab.id === activeTab.id}
							className={cn(
								'relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors [&_img]:transition-opacity',
								tab.id === activeTab.id
									? 'text-ink-bright'
									: 'text-ink-muted hover:text-ink-bright [&_img]:opacity-60 hover:[&_img]:opacity-100'
							)}
							role="tab"
							type="button"
							onClick={() => {
								setSelectedTab(tab.id);
								setParam('tab', tab.id);
							}}
						>
							{tab.provider ? (
								<ProviderMark bare label="responsive" provider={tab.provider} />
							) : (
								tab.label
							)}
							<span
								className={cn(
									'rounded-chip px-1.5 text-xs tabular-nums',
									needle && tab.shown > 0
										? 'bg-primary-30 text-ink-bright'
										: 'bg-surface-inset text-ink-muted'
								)}
							>
								{tab.loading ? '…' : needle && !tab.content ? tab.shown : tab.total}
							</span>
							{tab.id === activeTab.id && (
								<span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gradient-text" />
							)}
						</button>
					))}
				</div>

				<div className="flex flex-col gap-6 p-4 md:p-6">
					{activeTab.header}
					{activeTab.loading ? (
						<LoadingSpinner text="Loading emotes..." />
					) : activeTab.content ? (
						activeTab.content
					) : activeTab.shown === 0 ? (
						<p className="py-12 text-center text-ink-muted">
							{needle ? `No emotes matching "${query.trim()}"` : activeTab.empty}
						</p>
					) : (
						activeTab.sections
							.filter((section) => section.emotes.length)
							.map((section, index) => (
								<section key={section.title ?? index} className="flex flex-col gap-3">
									{section.title && (
										<h3 className="flex items-baseline gap-2 text-lg font-semibold text-ink-bright">
											{section.title}
											<span className="text-sm font-normal text-ink-faint">
												{section.emotes.length}
											</span>
										</h3>
									)}
									<div className={cn('grid gap-3', gridColumns[size])}>
										{section.emotes.map((emote) => {
											const key = usageKey(emote.provider, emote.id);

											return (
												<EmoteTile
													key={key}
													emote={emote}
													rank={rankOf.get(key)}
													size={size}
													usage={counts[key]}
													onOpen={openEmote}
												/>
											);
										})}
									</div>
								</section>
							))
					)}
					{!activeTab.loading && !needle && activeTab.footer}
				</div>
			</div>

			<EmoteDialog
				emote={resolvedEmote}
				usage={
					resolvedEmote ? counts[usageKey(resolvedEmote.provider, resolvedEmote.id)] : undefined
				}
				usageScope={usageScope}
				onClose={() => {
					setOpenKey(null);
					setParam('emote', null);
				}}
			/>
		</div>
	);
}
