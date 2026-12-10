function SortSelect({ value, onChange }) {
  return (
    <div className="field">
      <label htmlFor="sort">Sort</label>
      <select id="sort" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Listing order</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>
    </div>
  )
}

export default SortSelect
