'use client';

import Image from 'next/image';
import { ReactNode, useEffect, useState } from 'react';

import { getEmoteDetails } from '@/app/actions';
import { IconCheck } from '@/components/icons/check';
import { IconCopy } from '@/components/icons/copy';
import { IconExternal } from '@/components/icons/external';
import ProviderMark from '@/components/provider-mark';
import { Button } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { Modal } from '@/components/ui/modal';
import { formatFull, formatRelative, PROVIDERS } from '@/lib/providers';
import { cn } from '@/lib/utils';
import { EmoteDetails } from '@/types/api/tla';
import { ProviderEmote, UsageStat } from '@/types/providers';

type EmoteDialogProps = {
	emote: ProviderEmote | null;
	usage?: UsageStat;
	usageScope: string;
	onClose: () => void;
};

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5 rounded-control border border-line-soft bg-surface-inset px-3 py-2">
			<span className="text-xs uppercase tracking-wide text-ink-faint">{label}</span>
			<span className="break-word text-sm text-ink-bright">{children}</span>
		</div>
	);
}

function CopyButton({ label, value }: { label: string; value: string }) {
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		} catch {
			setCopied(false);
		}
	};

	return (
		<Button size="sm" variant="secondary" onClick={copy}>
			{copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
			{copied ? 'Copied' : label}
		</Button>
	);
}

export default function EmoteDialog({ emote, usage, usageScope, onClose }: EmoteDialogProps) {
	const [details, setDetails] = useState<EmoteDetails | null>(null);
	const [lightBackground, setLightBackground] = useState(false);

	useEffect(() => {
		setDetails(null);

		if (emote?.provider !== 'twitch') return;

		let cancelled = false;

		getEmoteDetails(emote.id)
			.then((result) => {
				if (!cancelled) setDetails(result);
			})
			.catch(() => null);

		return () => {
			cancelled = true;
		};
	}, [emote]);

	if (!emote) return null;

	const provider = PROVIDERS[emote.provider];
	const shareUrl =
		typeof window === 'undefined'
			? ''
			: (() => {
					const url = new URL(window.location.href);

					url.searchParams.set('emote', `${emote.provider}:${emote.id}`);

					return url.toString();
				})();

	return (
		<Modal isOpen size="2xl" onClose={onClose}>
			<div className="flex flex-col gap-5 pt-2">
				<div className="flex flex-wrap items-center gap-3 pr-8">
					<h2 className="break-word text-3xl font-bold text-ink-bright">{emote.name}</h2>
					<ProviderMark provider={emote.provider} />
				</div>

				<div className="flex flex-col gap-4 md:flex-row">
					<button
						className={cn(
							'flex min-h-48 flex-1 flex-col items-center justify-center gap-4 rounded-panel border border-line p-6 transition-colors',
							lightBackground ? 'bg-[#efeef1]' : 'bg-surface-inset'
						)}
						title="Toggle background"
						type="button"
						onClick={() => setLightBackground((value) => !value)}
					>
						<Image
							unoptimized
							alt={emote.name}
							className="h-28 w-auto max-w-full object-contain"
							height={128}
							src={emote.images[emote.images.length - 1]}
							width={128}
						/>
						<div className="flex items-end gap-4">
							{emote.images.map((src, index) => (
								<Image
									key={src}
									unoptimized
									alt={`${emote.name} ${index + 1}x`}
									className="w-auto object-contain"
									height={28 * (index + 1)}
									src={src}
									style={{ height: `${Math.min(28 * (index + 1), 84)}px` }}
									width={28 * (index + 1)}
								/>
							))}
						</div>
					</button>

					<div className="grid flex-1 grid-cols-2 content-start gap-2">
						{usage ? (
							<>
								<Fact label={`Uses in ${usageScope}`}>{formatFull(usage[0])}</Fact>
								<Fact label="Last used">{formatRelative(usage[1])}</Fact>
							</>
						) : null}
						{emote.originalName && <Fact label="Original name">{emote.originalName}</Fact>}
						{emote.owner && (
							<Fact label="Uploaded by">
								{emote.owner.login ? (
									<Link href={`/${emote.owner.login}`}>{emote.owner.name}</Link>
								) : (
									emote.owner.name
								)}
							</Fact>
						)}
						{details?.owner && (
							<Fact label="Owner">
								<Link href={`/${details.owner.login}`}>{details.owner.bestName}</Link>
							</Fact>
						)}
						{details?.artist && (
							<Fact label="Artist">
								<Link href={`/${details.artist}`}>{details.artist}</Link>
							</Fact>
						)}
						{emote.group && <Fact label="Type">{emote.group}</Fact>}
						{details?.setID && !details.isGlobal && (
							<Fact label="Emote set">
								<Link href={`/set/${details.setID}`}>{details.setID}</Link>
							</Fact>
						)}
						{emote.zeroWidth && <Fact label="Zero-width">Stacks on the previous emote</Fact>}
						{emote.animated && <Fact label="Format">Animated</Fact>}
						<Fact label="ID">
							<span className="font-mono text-xs">{emote.id}</span>
						</Fact>
					</div>
				</div>

				<div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
					<CopyButton label="Copy name" value={emote.name} />
					<CopyButton label="Copy image URL" value={emote.images[emote.images.length - 1]} />
					{shareUrl && <CopyButton label="Copy link" value={shareUrl} />}
					{emote.link && (
						<Button
							href={emote.link}
							size="sm"
							target={emote.provider === 'twitch' ? undefined : '_blank'}
							variant="default"
						>
							<IconExternal size={14} />
							{emote.provider === 'twitch' ? 'Details page' : `Open on ${provider.short}`}
						</Button>
					)}
				</div>
			</div>
		</Modal>
	);
}
