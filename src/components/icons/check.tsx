import { IconProps } from '@/types/icons';

export function IconCheck({ size = 24, color = '' }: IconProps) {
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
			<path d="M20 6 9 17l-5-5" />
		</svg>
	);
}
