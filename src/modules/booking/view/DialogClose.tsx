import React from 'react'
export function DialogClose() {
  return (
    <button
      type="button"
      aria-label="Закрыть"
      className="dialog-close"
      onClick={(event) => event.currentTarget.closest('dialog')?.close()}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 4L16 16M16 4L4 16" />
      </svg>
    </button>
  )
}
