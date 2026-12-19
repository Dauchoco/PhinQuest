export function Stars({ count }: { count: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <div className="stars" role="img" aria-label={`${count} sao`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= count ? 'on' : 'off'}>★</span>)}
    </div>
  );
}
