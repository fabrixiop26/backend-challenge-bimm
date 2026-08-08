/* eslint-disable @typescript-eslint/require-await */
import { GraphQLRequestContext } from '@apollo/server';
import { BaseContext } from '@apollo/server';
import { ApolloServerPlugin, GraphQLRequestListener } from '@apollo/server';
import { Plugin } from '@nestjs/apollo';
import { Logger } from '@nestjs/common';

@Plugin()
export class LoggingPlugin implements ApolloServerPlugin {
  private readonly logger = new Logger('graphql');

  async requestDidStart(
    ctx: GraphQLRequestContext<BaseContext>,
  ): Promise<GraphQLRequestListener<any>> {
    const startTime = Date.now();
    const { operationName, variables } = ctx.request;
    this.logger.log({ operationName, variables, message: 'request started' });

    return {
      // Fires if errors occurred during execution
      didEncounterErrors: async (ctx) => {
        ctx.errors.forEach((e) => this.logger.error(e.message));
      },

      // Fires right before sending the response back to the client
      willSendResponse: async () => {
        const duration = Date.now() - startTime;
        this.logger.log({ duration, message: 'response completed' });
      },
    };
  }
}
