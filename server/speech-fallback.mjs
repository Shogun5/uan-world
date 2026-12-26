// One wall-clock budget, including the response body. Never publish an empty clip.
export async function speechBytes({main, fallback, voice, primaryVoice, ask, warn, now = Date.now}) {
  const deadline = now() + 25000;
  async function read(url, speaker, budget) {
    const response = await ask(url, speaker, budget);
    if (!response.ok) throw new Error(String(response.status));
    const data = Buffer.from(await response.arrayBuffer());
    if (!data.length) throw new Error("語音內容是空的");
    return data;
  }
  if (main) {
    try { return await read(main, primaryVoice ?? voice, fallback ? 12000 : 25000); }
    catch (error) {
      if (!fallback) throw error;
      warn(error);
    }
  }
  const left = deadline - now();
  if (!fallback || left <= 0) throw new Error("沒有可用的語音服務或已逾時");
  return read(fallback, voice, left);
}
