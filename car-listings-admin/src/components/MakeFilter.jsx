function MakeFilter({ makes, value, onChange }) {
  return (
    <div className="field">
      <label htmlFor="make-filter">Make</label>
      <select id="make-filter" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All makes</option>
        {makes.map((make) => (
          <option key={make} value={make}>
            {make}
          </option>
        ))}
      </select>
    </div>
  )
}

export default MakeFilter
