export default function FilterTabs({ tabs, selectedTab, onSelectTab }) {
  const availableTabs = [
    { id: "all", label: "All" },
    ...tabs.map((tab) => typeof tab === "string" ? { id: tab, label: tab } : tab)
  ];

  return (
    <div className="flex gap-3 mt-6 flex-wrap">
      {availableTabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onSelectTab(tab.id)}
          className={`px-4 py-2 rounded-full text-sm transition
            ${selectedTab === tab.id
              ? "bg-teal-700 text-white"
              : "bg-[#12181A] text-gray-400 hover:bg-teal-900"}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
