import { PROVIDERS } from '@/lib/providers';
import { cn } from '@/lib/utils';
import { Provider } from '@/types/providers';

export default function ProviderMark({
	provider,
	bare = false
}: {
	provider: Provider;
	bare?: boolean;
}) {
	const meta = PROVIDERS[provider];

	return (
		<span
			className={cn(
				'inline-flex items-center gap-1.5 text-sm font-semibold',
				!bare && 'rounded-chip border border-line bg-surface-inset px-2 py-0.5'
			)}
		>
			<span
				aria-hidden="true"
				className="size-2.5 shrink-0 rounded-full"
				style={{ backgroundColor: meta.color, boxShadow: `0 0 8px ${meta.color}80` }}
			/>
			{meta.short}
		</span>
	);
}
