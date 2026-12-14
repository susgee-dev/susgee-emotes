import { IconArrowLeft } from '@/components/icons/arrow-left';
import { Link } from '@/components/ui/link';

export default function BackLink() {
	return (
		<Link className="w-fit" href="/" iconBefore={<IconArrowLeft size={16} />}>
			Back to search
		</Link>
	);
}
