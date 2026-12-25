/** The red asterisk after a required field's label. Screen readers get "required" from the input itself. */
export function RequiredMark() {
  return (
    <span aria-hidden className="ml-0.5 text-negative">
      *
    </span>
  );
}
