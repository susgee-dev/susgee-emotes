'use client';

import BadgeCategory from '@/components/badge-category';
import { TwitchBadges } from '@/types/api/tla';

type BadgeSectionProps = {
	badges: TwitchBadges;
};

export default function BadgeSection({ badges }: BadgeSectionProps) {
	const hasSubscriberBadges = badges.subscriber.length > 0;

	const hasBitsBadges = badges.bits.length > 0;

	if (!hasSubscriberBadges && !hasBitsBadges) return null;

	return (
		<div className="grid gap-6 md:grid-cols-2">
			{hasSubscriberBadges && (
				<BadgeCategory badges={badges.subscriber} title="Subscriber Badges" />
			)}

			{hasBitsBadges && <BadgeCategory badges={badges.bits} title="Bits Badges" />}
		</div>
	);
}
