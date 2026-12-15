'use client';

import Badge from '@/components/badge';
import { Badge as TwitchBadge } from '@/types/api/tla';

type BadgeCategoryProps = {
	title: string;
	badges: TwitchBadge[];
};

export default function BadgeCategory({ title, badges }: BadgeCategoryProps) {
	if (!badges.length) return null;

	return (
		<section className="flex flex-col gap-3">
			<h3 className="flex items-baseline gap-2 text-lg font-semibold text-ink-bright">
				{title}
				<span className="text-sm font-normal text-ink-faint">{badges.length}</span>
			</h3>
			<div className="flex flex-wrap gap-2">
				{badges.map((badge) => (
					<Badge key={badge.id} badge={badge} />
				))}
			</div>
		</section>
	);
}
