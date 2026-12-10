"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Request changes"
        description="Explain what the solver should change. They will be notified and can submit a revision."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Send feedback</Button>
          </>
        }
      >
        <Field label="Feedback" htmlFor="demo-feedback" required>
          <Textarea id="demo-feedback" placeholder="The p95 latency is still above 200 ms under the load test…" />
        </Field>
      </Dialog>
    </>
  );
}
