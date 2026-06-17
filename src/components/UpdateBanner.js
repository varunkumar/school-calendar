const UpdateBanner = ({ onRefresh }) => (
  <div className="fixed bottom-0 left-0 right-0 z-50 bg-primary-600 text-white text-sm py-3 px-4 flex items-center justify-between shadow-lg">
    <span>App updated — tap to get the latest version</span>
    <button
      onClick={onRefresh}
      className="ml-4 font-semibold underline underline-offset-2 whitespace-nowrap"
    >
      Refresh
    </button>
  </div>
);

export default UpdateBanner;
