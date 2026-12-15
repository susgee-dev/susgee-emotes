import Image from 'next/image';

import { PROVIDERS } from '@/lib/providers';
import { cn } from '@/lib/utils';
import { Provider } from '@/types/providers';

// show: logo + name, responsive: name only from sm up, hide: logo only
type LabelMode = 'show' | 'responsive' | 'hide';

export default function ProviderMark({
	provider,
	bare = false,
	label = 'show'
}: {
	provider: Provider;
	bare?: boolean;
	label?: LabelMode;
}) {
	const meta = PROVIDERS[provider];

	return (
		<span
			className={cn(
				'inline-flex items-center gap-1.5 text-sm font-semibold',
				!bare && 'rounded-chip border border-line bg-surface-inset px-2 py-0.5'
			)}
			title={label === 'show' ? undefined : meta.label}
		>
			<Image
				unoptimized
				alt=""
				aria-hidden="true"
				className="size-4 shrink-0"
				height={16}
				src={`/providers/${provider}.svg`}
				width={16}
			/>
			<span
				className={cn(label === 'hide' && 'sr-only', label === 'responsive' && 'max-sm:sr-only')}
			>
				{meta.short}
			</span>
		</span>
	);
}
