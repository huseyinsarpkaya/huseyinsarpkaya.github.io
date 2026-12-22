export function whenNear(element, run) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      run();
    },
    { rootMargin: '300px' },
  );
  io.observe(element);
  return () => io.disconnect();
}
