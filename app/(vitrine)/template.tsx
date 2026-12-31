import React from 'react';

export default function VitrineTemplate({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="lumina-page-enter">{children}</div>;
}
