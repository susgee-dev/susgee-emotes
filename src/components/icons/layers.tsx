import { IconProps } from '@/types/icons';

export function IconLayers({ size = 24, color = '' }: IconProps) {
	return (
		<svg
			aria-hidden="true"
			className={color}
			fill="none"
			height={size}
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="1.75"
			viewBox="0 0 24 24"
			width={size}
			xmlns="http://www.w3.org/2000/svg"
		>
			<path d="m12 2 10 5-10 5L2 7z" />
			<path d="m2 17 10 5 10-5M2 12l10 5 10-5" />
		</svg>
	);
}
