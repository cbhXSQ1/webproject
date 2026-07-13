export default function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="text-center py-12">
      <p className="text-red-500 mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-blue-600 hover:underline">
          重试
        </button>
      )}
    </div>
  );
}
