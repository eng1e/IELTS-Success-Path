import { ExternalLink, Headphones } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AudioPlayer from "./audio-player";
import { listeningTracks, externalResources } from "@/data/listening-resources";

export default function ListeningTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-1">IELTS Listening Practice</h2>
        <p className="text-sm text-muted-foreground">
          Academic-level audio from BBC 6 Minute English — topics matched to real IELTS listening sections.
          These are licensed for personal learning use.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {listeningTracks.map((track) => (
          <AudioPlayer key={track.id} track={track} />
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Headphones className="h-4 w-4 text-primary" />
            Official & Recommended Resources
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {externalResources.map((res) => (
            <a
              key={res.id}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
            >
              <span className="text-xl shrink-0 mt-0.5">{res.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium group-hover:text-primary transition-colors">
                    {res.title}
                  </p>
                  {res.free && (
                    <span className="text-xs bg-green-100 text-green-700 font-semibold px-1.5 py-0.5 rounded">
                      FREE
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{res.description}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 group-hover:text-primary transition-colors" />
            </a>
          ))}
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border">
        <strong>Tip:</strong> In the actual IELTS Listening test, you hear each recording only once. Practise
        answering questions without rewinding. Use the replay button here to check your understanding after
        answering, not before.
      </div>
    </div>
  );
}
