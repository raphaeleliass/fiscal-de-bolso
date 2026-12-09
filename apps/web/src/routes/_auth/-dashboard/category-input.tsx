import { Autocomplete } from "@base-ui/react/autocomplete";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { comparableText } from "./expense";

type CategoryInputProps = {
	id: string;
	value: string;
	onValueChange: (category: string) => void;
	/** Most relevant first; the list shows them in this order. */
	suggestions: string[];
	readOnly?: boolean;
	"aria-describedby"?: string;
};

const visibleSuggestionLimit = 8;

// Accent- and case-insensitive, so "alimentacao" still finds "Alimentação".
const matchesCategory = (category: string, query: string) =>
	comparableText(category).includes(comparableText(query));

/**
 * A free-text field that offers the categories already in use, so the same
 * category isn't typed three different ways. A new name is still accepted.
 */
export function CategoryInput({
	id,
	value,
	onValueChange,
	suggestions,
	readOnly,
	"aria-describedby": describedBy,
}: CategoryInputProps) {
	return (
		<Autocomplete.Root
			items={suggestions}
			value={value}
			onValueChange={(nextValue) => onValueChange(nextValue)}
			filter={matchesCategory}
			limit={visibleSuggestionLimit}
			openOnInputClick
			autoHighlight
			readOnly={readOnly}
		>
			<Autocomplete.Input
				id={id}
				aria-describedby={describedBy}
				maxLength={60}
				autoComplete="off"
				render={<Input variant="comfortable" />}
			/>
			<Autocomplete.Portal>
				<Autocomplete.Positioner
					className="isolate z-50 outline-none"
					sideOffset={4}
				>
					<Autocomplete.Popup className="bg-popover text-popover-foreground ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 max-h-[min(18rem,var(--available-height))] w-(--anchor-width) overflow-y-auto rounded-none shadow-md ring-1 duration-100 outline-none">
						<Autocomplete.List className="py-1 outline-none data-empty:p-0">
							{(category: string) => (
								<Autocomplete.Item
									key={category}
									value={category}
									className="data-highlighted:bg-accent data-highlighted:text-accent-foreground flex min-h-11 cursor-default items-center px-3 text-sm outline-hidden select-none sm:min-h-9"
								>
									{category}
								</Autocomplete.Item>
							)}
						</Autocomplete.List>
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		</Autocomplete.Root>
	);
}
