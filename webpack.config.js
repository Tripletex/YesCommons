const path = require('path')
const HtmlWebpackPlugin = require('html-webpack-plugin')

// Builds the reference page (src/page) into dist/, which the Pages workflow publishes.
module.exports = (env, argv) => ({
  entry: './src/page/app.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash].js',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        loader: 'ts-loader',
        exclude: /node_modules/,
        options: { compilerOptions: { noEmit: false } },
      },
    ],
  },
  mode: argv.mode || 'production',
  resolve: {
    extensions: ['.ts', '.js'],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/page/index.html',
      favicon: './favicon.ico',
    }),
  ],
  devtool: 'source-map',
  performance: {
    // The bank registry is part of the bundle (about 60 KB gzipped); that is fine for this page.
    maxAssetSize: 400000,
    maxEntrypointSize: 400000,
  },
  devServer: {
    port: 3001,
  },
})
