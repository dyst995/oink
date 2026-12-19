type TabItem<T extends string> = {
  id: T
  label: string
}

type TabsProps<T extends string> = {
  label: string
  value: T
  items: readonly TabItem<T>[]
  onChange: (value: T) => void
}

export function Tabs<T extends string>({ label, value, items, onChange }: TabsProps<T>) {
  return (
    <div className="ui-tab-row" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          className={value === item.id ? 'ui-tab is-active' : 'ui-tab'}
          aria-selected={value === item.id}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
