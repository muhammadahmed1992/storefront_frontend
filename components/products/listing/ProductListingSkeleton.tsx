export default function ProductListingSkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="card overflow-hidden animate-pulse">
          <div className="aspect-square bg-neutral-200" />
          <div className="grid gap-3 p-4">
            <div className="h-3 w-1/3 rounded-full bg-neutral-200" />
            <div className="h-4 w-2/3 rounded-full bg-neutral-200" />
            <div className="h-4 w-1/2 rounded-full bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
