interface MiniBookCoverProps {
  title: string;
  author: string;
  coverBg: string;
  coverAccent: string;
}

export function MiniBookCover({
  title,
  author,
  coverBg,
  coverAccent,
}: MiniBookCoverProps) {
  const shortAuthor = (author || 'PustakaOne').split(' ').slice(-1)[0];

  return (
    <div
      className="w-12 h-[68px] shrink-0 rounded-lg book-spine p-1.5 flex flex-col justify-between relative overflow-hidden select-none"
      style={{ backgroundColor: coverBg }}
      aria-hidden="true"
    >
      <span
        className="text-[6.5px] font-semibold uppercase tracking-wider truncate opacity-85"
        style={{ color: coverAccent }}
      >
        {shortAuthor}
      </span>
      <div>
        <div
          className="w-3.5 h-[1px] mb-1 opacity-75"
          style={{ backgroundColor: coverAccent }}
        />
        <span className="font-serif text-[8.5px] font-semibold text-white leading-[1.15] line-clamp-2 block">
          {title}
        </span>
      </div>
    </div>
  );
}

interface EditorialBookCoverProps {
  title: string;
  author: string;
  category: string;
  coverBg: string;
  coverAccent: string;
  compact?: boolean;
}

export function EditorialBookCover({
  title,
  author,
  category,
  coverBg,
  coverAccent,
  compact = false,
}: EditorialBookCoverProps) {
  return (
    <div
      className={`${
        compact ? 'w-24 p-2.5' : 'w-full p-3'
      } aspect-[2/3] shrink-0 rounded-xl book-spine flex flex-col justify-between relative overflow-hidden select-none`}
      style={{ backgroundColor: coverBg }}
      aria-hidden="true"
    >
      <div
        className={`${
          compact ? 'text-[8px]' : 'text-[9px]'
        } font-semibold uppercase tracking-[0.14em] opacity-85 truncate`}
        style={{ color: coverAccent }}
      >
        {author}
      </div>
      <div>
        <div
          className={`${compact ? 'w-5 mb-1.5' : 'w-6 mb-2'} h-[1.5px] opacity-75`}
          style={{ backgroundColor: coverAccent }}
        />
        <div
          className={`font-serif ${
            compact ? 'text-[12px]' : 'text-[14px]'
          } font-semibold text-white leading-[1.2] line-clamp-3`}
        >
          {title}
        </div>
      </div>
      <div
        className={`flex items-center justify-between ${
          compact ? 'text-[7.5px]' : 'text-[8.5px]'
        } text-white/65 uppercase tracking-widest`}
      >
        <span className="truncate pr-1">{category}</span>
        <span className="shrink-0">P1</span>
      </div>
    </div>
  );
}
