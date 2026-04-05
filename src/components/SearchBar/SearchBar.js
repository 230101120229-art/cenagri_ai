const SearchBar = ({ placeholder, onChange }) => (
  <input
    type="text"
    placeholder={placeholder}
    className="border p-2 rounded w-full"
    onChange={onChange}
  />
);

export default SearchBar;
