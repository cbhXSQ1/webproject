export default function EmptyState({
  message = '暂无数据',
}: {
  message?: string;
}) {
  return (
    <div className="text-center py-12">
      <p className="text-gray-400 text-lg">{message}</p>
    </div>
  );
}