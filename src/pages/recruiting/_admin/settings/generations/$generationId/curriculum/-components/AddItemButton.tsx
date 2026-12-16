import { AddIcon } from "@umc-product/icons"

interface AddItemButtonProps {
  label: string
  onClick: () => void
}

export function AddItemButton({ label, onClick }: AddItemButtonProps) {
  return (
    <button
      aria-label={label}
      className="flex size-12 items-center justify-center self-center rounded-full border border-teal-grey-100 bg-white text-teal-grey-700 hover:bg-teal-grey-50"
      onClick={onClick}
      type="button"
    >
      <AddIcon aria-hidden="true" size={30} />
    </button>
  )
}
