export function ErrorNotice({ message }: { message: string }) {
  if (!message) return null;
  return <p className="notice error" role="alert">{message}</p>;
}

export function SuccessNotice({ message }: { message: string }) {
  if (!message) return null;
  return <p className="notice success" role="status">{message}</p>;
}
