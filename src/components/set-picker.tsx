'use client';

import { useEffect, useRef, useState } from 'react';

import { IconChevronDown } from '@/components/icons/chevron-down';
import { cn } from '@/lib/utils';
import { EmoteSetSummary } from '@/types/providers';

type SetPickerProps = {
	sets: EmoteSetSummary[];
	selectedId: string | null;
	onSelect: (id: string) => void;
};

export default function SetPicker({ sets, selectedId, onSelect }: SetPickerProps) {
	const [open, setOpen] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const selected = sets.find((set) => set.id === selectedId) ?? sets[0];

	useEffect(() => {
		if (!open) return;

		const close = (event: MouseEvent | KeyboardEvent) => {
			if (
				event instanceof KeyboardEvent
					? event.key === 'Escape'
					: !root.current?.contains(event.target as Node)
			) {
				setOpen(false);
			}
		};

		document.addEventListener('mousedown', close);
		document.addEventListener('keydown', close);

		return () => {
			document.removeEventListener('mousedown', close);
			document.removeEventListener('keydown', close);
		};
	}, [open]);

	if (!selected) return null;

	return (
		<div ref={root} className="relative w-fit">
			<button
				aria-expanded={open}
				aria-haspopup="listbox"
				className="flex items-center gap-3 rounded-control border border-line bg-surface-inset px-3 py-2 text-left transition-colors hover:border-primary-60"
				type="button"
				onClick={() => setOpen((value) => !value)}
			>
				<span className="flex flex-col">
					<span className="text-xs uppercase tracking-wide text-ink-faint">
						{selected.active ? 'Active set' : 'Set'}
					</span>
					<span className="font-semibold text-ink-bright">{selected.name}</span>
				</span>
				<span className="rounded-chip bg-surface-raised px-2 py-0.5 text-xs tabular-nums text-ink-muted">
					{selected.count}
					{selected.capacity > 0 && ` / ${selected.capacity}`}
				</span>
				<span className={cn('text-ink-muted transition-transform', open && 'rotate-180')}>
					<IconChevronDown size={18} />
				</span>
			</button>

			{open && (
				<ul
					className="absolute left-0 top-full z-30 mt-2 flex max-h-80 w-max min-w-full max-w-[20rem] flex-col gap-1 overflow-y-auto rounded-control border border-line bg-surface-raised p-1.5 shadow-2xl"
					role="listbox"
				>
					{sets.map((set) => (
						<li key={set.id}>
							<button
								aria-selected={set.id === selected.id}
								className={cn(
									'flex w-full items-center justify-between gap-4 rounded-chip px-3 py-2 text-left text-sm transition-colors',
									set.id === selected.id
										? 'bg-primary-30 text-ink-bright'
										: 'text-ink hover:bg-accent hover:text-ink-bright'
								)}
								role="option"
								type="button"
								onClick={() => {
									onSelect(set.id);
									setOpen(false);
								}}
							>
								<span className="flex min-w-0 items-center gap-2">
									{set.active && (
										<span
											className="size-2 shrink-0 rounded-full bg-success"
											title="Active in chat"
										/>
									)}
									<span className="truncate">{set.name}</span>
									{set.personal && <span className="text-xs text-ink-faint">personal</span>}
								</span>
								<span className="tabular-nums text-ink-muted">{set.count}</span>
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
